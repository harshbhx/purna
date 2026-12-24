// "Listen", on the guides and the help pages. Reading is hard for somebody who misses one side: the beginnings of the lines go
// missing. So the device reads the page to them, or to whoever has their hands full. What's being read has a bright line down its
// left side, the one we suggest for a page of their own (guides/meals-pills-and-reading).
import { Pause, Play, Undo2, Volume2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { read, voiceFor, wordsOf, type Reading } from "@/lib/aloud";

export function Listen({ of }: { /** The part of the page that's read: a selector. */ of: string }) {
  const [can, setCan] = useState(false), [is, setIs] = useState<"off" | "on" | "paused">("off"), reading = useRef<Reading | null>(null), marked = useRef<HTMLElement | null>(null), calm = useReducedMotion();
  // Some browsers find their voices a moment after the page is up.
  useEffect(() => {
    if (typeof speechSynthesis === "undefined") return;
    const look = () => setCan(voiceFor("en") !== null);
    look();
    speechSynthesis.addEventListener?.("voiceschanged", look);
    return () => speechSynthesis.removeEventListener?.("voiceschanged", look);
  }, []);
  const mark = useCallback((el: HTMLElement | null) => {
    marked.current?.removeAttribute("data-aloud");
    marked.current = el;
    if (!el) return;
    el.setAttribute("data-aloud", "");
    const r = el.getBoundingClientRect(), high = window.innerHeight;
    if (r.top < high * 0.14 || r.bottom > high * 0.78) el.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
  }, [calm]);
  /** The bar goes when the reading does. If the focus was in it, it goes back to where this began. */
  const over = useCallback(() => {
    if (document.getElementById("listen-bar")?.contains(document.activeElement)) document.getElementById("listen")?.focus({ preventScroll: true });
    reading.current = null;
    mark(null);
    setIs("off");
  }, [mark]);
  const stop = () => { reading.current?.stop(); over(); };
  // Leaving the page ends it. A browser goes on talking otherwise.
  useEffect(() => { const off = () => reading.current?.stop(); window.addEventListener("pagehide", off); return () => { window.removeEventListener("pagehide", off); off(); }; }, []);
  function start() {
    const root = document.querySelector<HTMLElement>(of), voice = voiceFor("en");
    if (!root || !voice) return;
    setIs("on");
    reading.current = read(wordsOf(root), voice, mark, over);
  }
  if (!can) return null;
  const on = is !== "off";
  return (
    <>
      <Button id="listen" type="button" variant="outline" className="no-print" onClick={on ? stop : start}>{on ? <X aria-hidden="true" /> : <Volume2 aria-hidden="true" />}{on ? "Stop reading" : "Listen"}</Button>
      {on && (
        <div id="listen-bar" role="group" aria-label="Reading aloud" className="no-print on-night fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 gap-2 bg-night px-3 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:inset-x-auto sm:bottom-6 sm:left-1/2 sm:-translate-x-1/2 sm:rounded-full sm:px-3 sm:pb-3 *:px-3 sm:*:px-7">
          <Button id="listen-back" type="button" size="lg" variant="night" onClick={() => { reading.current?.back(); setIs("on"); }}><Undo2 aria-hidden="true" />Again</Button>
          <Button id="listen-pause" type="button" size="lg" onClick={() => { if (is === "on") reading.current?.pause(); else reading.current?.go(); setIs(is === "on" ? "paused" : "on"); }}>{is === "on" ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}{is === "on" ? "Pause" : "Carry on"}</Button>
          <Button id="listen-stop" type="button" size="lg" variant="night" onClick={stop}><X aria-hidden="true" />Stop</Button>
        </div>
      )}
    </>
  );
}
