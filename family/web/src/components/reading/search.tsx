// The help centre's search: on its front page, and behind the "/" key or the Search button on every other one. It looks
// through the help pages and the guides, on this device.
import { Search } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { find } from "@/lib/find";
import { mailto } from "@/lib/facts";
import type { Findable } from "@/lib/reading";
import { cn } from "@/lib/utils";

let words: Promise<Findable[]> | null = null;
const fetchWords = () => (words ??= import("virtual:purna/search").then((m) => m.default));

export function HelpSearch({ floating = false, input, className }: { /** The answers lie over the page instead of pushing it down. */ floating?: boolean; input?: RefObject<HTMLInputElement>; className?: string }) {
  const [q, setQ] = useState(""), [list, setList] = useState<Findable[] | null>(null), [ready, setReady] = useState(!floating), [away, setAway] = useState(false);
  const own = useRef<HTMLInputElement>(null), box = input ?? own, form = useRef<HTMLFormElement>(null), id = useId();
  // The front page is there before its code is: until then the box can't answer, so it doesn't take letters either.
  useEffect(() => setReady(true), []);
  const wake = () => { setAway(false); void fetchWords().then(setList, () => { words = null; }); };
  const hits = useMemo(() => (list ? find(list, q) : []), [list, q]), asked = q.trim().length > 1;
  const open = asked && !!list && !away;
  useEffect(() => {
    if (!floating || !open) return;
    const out = (e: Event) => { if (!form.current?.contains(e.target as Node)) setAway(true); };
    document.addEventListener("pointerdown", out);
    document.addEventListener("focusin", out);
    return () => { document.removeEventListener("pointerdown", out); document.removeEventListener("focusin", out); };
  }, [floating, open]);
  // Up and down walk through the answers, from the box and back to it.
  const walk = (e: KeyboardEvent) => {
    if (e.key === "Escape" && floating && open) { setAway(true); box.current?.focus(); e.stopPropagation(); return; }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const all = [box.current, ...(form.current?.querySelectorAll<HTMLElement>("[data-hit]") ?? [])], i = all.indexOf(document.activeElement as HTMLElement);
    const to = all[Math.min(all.length - 1, Math.max(0, i + (e.key === "ArrowDown" ? 1 : -1)))];
    if (to && i >= 0) { e.preventDefault(); to.focus(); }
  };
  return (
    <form ref={form} role="search" onKeyDown={walk} onSubmit={(e) => { e.preventDefault(); if (hits[0] && open) location.assign(hits[0].path); }} className={cn("relative", className)}>
      <label className="relative block">
        <span className="sr-only">Search help and guides</span>
        <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-6 size-6 -translate-y-1/2 text-muted-foreground" />
        <input ref={box} type="search" name="q" value={q} disabled={!ready} autoComplete="off" enterKeyHint="go" placeholder="Search help" aria-describedby={`${id}-n`}
          onFocus={wake} onChange={(e) => { setQ(e.target.value); wake(); }}
          className="h-[66px] w-full rounded-full border-2 border-input bg-card pr-6 pl-[62px] text-[20px] text-foreground outline-none placeholder:text-muted-foreground focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-100 [&::-webkit-search-cancel-button]:brightness-50 [&::-webkit-search-cancel-button]:grayscale" />
      </label>
      <p id={`${id}-n`} role="status" className="sr-only">{!open ? "" : hits.length === 0 ? "Nothing found" : hits.length === 1 ? "1 result" : `${hits.length} results`}</p>
      {open && (
        <div className={cn(floating ? "absolute inset-x-0 top-[calc(100%+10px)] z-30 max-h-[min(560px,64vh)] overflow-y-auto rounded-3xl border border-border bg-card p-2.5 shadow-[0_34px_80px_-28px_rgb(23_10_38/0.5)]" : "mt-4")}>
          {hits.length === 0 ? <p className="m-0 px-4 py-4 text-[18px]">Nothing about “{q.trim()}” yet. Try another word, or <a href={mailto(`Help: ${q.trim()}`)}>ask us</a>.</p> : (
            <ul aria-label="Search results" className="m-0 flex list-none flex-col p-0">
              {hits.map((h) => (
                <li key={h.path}>
                  <a href={h.path} data-hit className="block rounded-2xl px-4 py-3 text-foreground no-underline outline-none hover:bg-muted focus-visible:bg-muted focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ring">
                    <span className="block text-[18px] leading-snug font-semibold text-link">{h.heading ?? h.page}</span>
                    <span className="mt-0.5 block text-[16px] leading-snug text-muted-foreground"><span className="font-semibold">{h.guide ? "Guide" : h.heading ? h.page : "Help"}.</span> {h.bit[0]}{h.bit[1] && <mark className="rounded-[4px] bg-marigold px-0.5 text-[#2a1140]">{h.bit[1]}</mark>}{h.bit[2]}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </form>
  );
}

/** "/" goes to the search, as it does on most help sites. */
export function useSlash(go: () => void) {
  useEffect(() => {
    const on = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement | null)?.closest?.("input, textarea, select, [contenteditable]")) return;
      e.preventDefault();
      go();
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [go]);
}

export function SearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const box = useRef<HTMLInputElement>(null);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent wide className="top-3 max-h-[calc(100dvh-24px)] translate-y-0 content-start sm:top-[11vh] sm:max-h-[78vh] data-[state=open]:animate-[fade-in_140ms_ease-out]" onOpenAutoFocus={(e) => { e.preventDefault(); requestAnimationFrame(() => box.current?.focus()); }}>
        <DialogTitle>Search</DialogTitle>
        <DialogDescription className="sr-only">Looks through the help pages and the guides.</DialogDescription>
        <HelpSearch input={box} />
      </DialogContent>
    </Dialog>
  );
}
