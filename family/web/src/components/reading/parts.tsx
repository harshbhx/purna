// What the guides and the help pages share around their words.
import { Check, Printer, Send } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import { FlowerTile } from "@/components/brand/flower";
import { Cut } from "@/components/site/cut";
import { Button } from "@/components/ui/button";
import { flowerFrom } from "@/lib/flower";
import { KIT, type KitName } from "@/lib/kit";
import type { Page, PageMeta } from "@/lib/reading";
import { cn } from "@/lib/utils";
import { DrawnArt } from "./drawn-art";

export const GROUND: Record<PageMeta["ground"], string> = { petal: "on-petal", dusk: "on-dusk", marigold: "on-marigold", night: "on-night" };

/** Every picture has its own shape, so each says how wide it is beside a plate, and how much of it hangs over the bottom and
 *  the right edge of a panel (less than nothing: it stays that far away from it). */
const SITS: Record<string, { ratio?: number; room: number; down: number; right: number; /** It runs off the bottom of any panel. */ edge?: true }> = {
  plate: { room: 1, down: 0.24, right: 0.07 }, clock: { room: 0.92, down: 0.22, right: 0.06 }, mug: { room: 0.94, down: 0.14, right: 0 }, book: { room: 1.12, down: 0.16, right: 0.08 },
  drawing: { room: 0.68, down: 0.12, right: -0.16 }, pills: { room: 0.42, down: 0.2, right: -0.42 }, glasses: { room: 1.02, down: -0.42, right: -0.07 },
  door: { ratio: 1, room: 0.8, down: 0.085, right: -0.06 }, "half-daisy": { ratio: 0.5, room: 0.44, down: 0.06, right: -0.12 }, table: { ratio: 1, room: 0.88, down: 0, right: 0 },
  daisy: { room: 0.94, down: 0.2, right: 0.05 }, bump: { ratio: 1.083, room: 0.86, down: 0, right: 0, edge: true }, cutlery: { ratio: 1.12, room: 0.86, down: 0, right: -0.06, edge: true }, sleeve: { ratio: 1.111, room: 0.84, down: 0.12, right: -0.05 },
  wheel: { ratio: 1, room: 0.92, down: 0.24, right: 0.06 }, patches: { ratio: 2.167, room: 1.04, down: -0.4, right: -0.05 }, armchair: { ratio: 1.043, room: 0.86, down: 0.05, right: -0.08 },
};

/** A guide's picture: from the kit, or a round's own table, or drawn. Whoever uses it gives a width in plates, such as
 *  w-[calc(var(--room)*60%)], and one of two heights: aspect-(--whole), or aspect-(--hung) to let it hang over the edge below. */
export function Art({ name, eager = false, sizes, className }: { name: string | null; eager?: boolean; sizes?: string; className?: string }) {
  if (!name) return null;
  const { ratio, room, down, right, edge } = SITS[name], box = name in KIT ? KIT[name as KitName].box : null;
  const wide = ratio ?? (box![2] - box![0]) / (box![3] - box![1]);
  return (
    <div data-edge={edge} className={cn("min-h-0", className)} style={{ "--room": room, "--right": `${right * 100}%`, "--whole": wide.toFixed(3), "--hung": (wide / (1 - down)).toFixed(3) } as CSSProperties}>
      {box ? <Cut name={name as KitName} eager={eager} sizes={sizes} className="w-full" />
        : name === "table" ? (
          <picture className="rounded-[inherit]">
            <source type="image/avif" srcSet="/media/table/flowers.avif" />
            <img src="/media/table/flowers.webp" alt="" width={1440} height={900} draggable={false} loading={eager ? "eager" : "lazy"} decoding="async" className="block aspect-square w-full rounded-[inherit] object-cover select-none" />
          </picture>
        ) : <DrawnArt name={name} className="w-full" />}
    </div>
  );
}

/** Where this page sits: Guides / At home. */
export function Trail({ to, name, group }: { to: string; name: string; group: string }) {
  return (
    <nav aria-label="Breadcrumb" className="no-print text-[17px]">
      <ol className="m-0 flex list-none flex-wrap items-center gap-x-2.5 p-0"><li><a href={to} className="font-semibold">{name}</a></li><li aria-hidden="true" className="text-muted-foreground">/</li><li className="text-muted-foreground">{group}</li></ol>
    </nav>
  );
}

/** Which heading is being read. */
function useReading(ids: string[]): string | null {
  const [now, setNow] = useState<string | null>(null), key = ids.join(" ");
  useEffect(() => {
    let next = 0;
    const look = () => {
      next = 0;
      const past = key.split(" ").filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < 180);
      setNow(past.length ? past[past.length - 1] : null);
    };
    const on = () => { next ||= requestAnimationFrame(look); };
    look();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { cancelAnimationFrame(next); window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, [key]);
  return now;
}
export function OnThisPage({ toc, className }: { toc: Page["toc"]; className?: string }) {
  const now = useReading(toc.map((t) => t.id));
  if (toc.length < 2) return null;
  return (
    <nav aria-label="On this page" className={cn("no-print", className)}>
      <h2 className="m-0 font-sans text-[16px] font-semibold tracking-normal text-muted-foreground">On this page</h2>
      <ul className="m-0 mt-3 flex list-none flex-col gap-0.5 p-0">
        {toc.map((t) => (
          <li key={t.id}>
            <a href={`#${t.id}`} aria-current={now === t.id ? "location" : undefined} className={cn("relative block py-1.5 pl-5 text-[16.5px] leading-snug text-foreground no-underline decoration-marigold underline-offset-4 hover:underline before:absolute before:top-[9px] before:left-0 before:size-2.5 before:rounded-full before:transition-colors", now === t.id ? "font-semibold before:bg-marigold" : "before:bg-transparent")}>{t.words}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Print it, or send it to someone: a phone's own share sheet where there is one, else the address is copied. */
export function PageActions({ title, className }: { title: string; className?: string }) {
  const [sent, setSent] = useState<string | null>(null);
  const send = async () => {
    const url = location.href.split("#")[0];
    if (typeof navigator.share === "function" && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ title, url }); } catch { /* closed again */ } return; }
    try { await navigator.clipboard.writeText(url); setSent("Link copied"); setTimeout(() => setSent(null), 2200); } catch { setSent("Copy it from the address bar"); }
  };
  return (
    <div className={cn("no-print flex flex-wrap items-center gap-2.5", className)}>
      <Button type="button" variant="outline" onClick={() => void send()}>{sent ? <Check aria-hidden="true" /> : <Send aria-hidden="true" />}{sent ?? "Send to someone"}</Button>
      <Button type="button" variant="outline" onClick={() => window.print()}><Printer aria-hidden="true" />Print</Button>
      <span role="status" className="sr-only">{sent}</span>
    </div>
  );
}

/** The one invitation inside a guide. Whoever reads this at night can't ask a therapist now, but can try a round alone. */
export function TryRound() {
  return (
    <aside aria-label="Practice with Purna" className="no-print on-night mt-16 grid items-center gap-x-9 gap-y-6 rounded-3xl p-7 sm:grid-cols-[auto_1fr] md:rounded-[36px] md:p-9">
      <FlowerTile petals={flowerFrom(3, 6, 6, 6)} className="!m-0 w-[112px] !bg-transparent !p-0 md:w-[136px]" />
      <div>
        <p className="display m-0 text-[27px] leading-[1.1] md:text-[31px]">Try a round yourself first</p>
        <p className="m-0 mt-2.5 max-w-[54ch] text-[18px] text-pretty">Purna is a quiet search on a table: find the whole ones, leave the broken ones. It takes a couple of minutes, it’s free, and it runs right here. If it looks right for them, show it to their therapist, and practise together.</p>
        <p className="m-0 mt-2.5 max-w-[54ch] text-[17px] text-pretty text-muted-foreground">So far it’s been tested only with simulated players, and the first pilot with people who have neglect is in preparation. Until studies can tell, we don’t promise that it helps.</p>
        <Button asChild size="lg" className="mt-5"><a href="/play">Start a round</a></Button>
      </div>
    </aside>
  );
}
