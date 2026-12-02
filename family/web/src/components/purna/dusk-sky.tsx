// The sky behind the hero and the closing band: slow pools of indigo, violet and plum drifting under a warm pool of
// lamplight at the lower left, where the bell and the beam come from. Pure CSS (styles.css, "The sky"): each pool is a
// soft radial gradient on its own layer that only moves, so the browser's compositor animates it without touching
// the main thread, and nothing has to load first. It stands still with reduced motion.
// (It was a WebGL shader until 3 Dec 2026; on machines without a fast GPU that blocked the main thread for seconds.)
import { useResolvedTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** Fills its positioned parent. `tone="night"` keeps the dark sky in both themes (bands that are always night). */
export function DuskSky({ className, tone = "auto", warmth = 1 }: { className?: string; tone?: "auto" | "night"; warmth?: number }) {
  const theme = useResolvedTheme();
  const dark = tone === "night" || theme !== "light";
  return (
    <div aria-hidden="true" className={cn("dusk-sky pointer-events-none absolute inset-0 overflow-hidden", dark ? "is-dark" : "is-light", className)} style={{ ["--warmth" as string]: String(warmth) }}>
      <div className="dusk-pool p1" />
      <div className="dusk-pool p2" />
      <div className="dusk-pool p3" />
      <div className="dusk-lamp absolute inset-0" />
      <div className="dusk-fade absolute inset-x-0 bottom-0 h-40" />
    </div>
  );
}
